#include <iostream>
using namespace std;

int Faktoriyel(int n)
{
    if (n <= 1)
    {
        return 1;
    }
    return n * Faktoriyel(n - 1);
}

int main()
{
    cout << Faktoriyel(4) << endl;
    return 0;
}
