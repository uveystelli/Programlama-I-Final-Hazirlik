#include <iostream>
using namespace std;

void artir(int x)
{
    x = x + 10;
}
int artirVeDondur(int x)
{
    return x + 10;
}

int main()
{
    int a = 5;
    artir(a);
    cout << a << endl;
    a = artirVeDondur(a);
    cout << a << endl;
    return 0;
}
