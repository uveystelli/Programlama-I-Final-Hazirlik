#include <iostream>
using namespace std;

int Kare(int n)
{
    return n * n;
}

int main()
{
    int d[3] = {2, 3, 4};
    for (int i = 0; i < 3; i++)
    {
        cout << Kare(d[i]) << " ";
    }
    cout << endl;
    return 0;
}
